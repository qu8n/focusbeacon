import pandas as pd
from typing import Any, Dict, List, Literal
import numpy as np
from api_utils.time import get_naive_local_today, m_to_ms, \
    ms_to_h_decimal, WeekStartDay

# Focusmate lets you book a slot that has already begun, so the scheduled
# start is not always the moment joining became possible. Punctuality is
# measured from whichever came last, the start or the booking: you cannot show
# up on time for a session that did not exist when its slot opened.
#
# These are naive local wall clocks, so inside a DST fall-back hour the two can
# order wrong. Untouched: the gap it distorts is indistinguishable from a real
# late booking by then, and fixing it means comparing UTC instants upstream.
def joinable_from(sessions: pd.DataFrame) -> pd.Series:
    return sessions[['start_time', 'requested_at']].max(axis=1)


# How late you can join and still count as on time. One definition shared by
# the history table and the punctuality chart -- they used to disagree (2
# minutes vs 60s), so the same session could read "On time: Yes" in history
# while the chart counted it Late. 60s is what the punctuality card's popover
# tells users.
ON_TIME_GRACE_SECONDS = 60

# Sessions either side of a weekend still count as consecutive, but only when
# the gap really is just that weekend. Keyed by (previous weekday, current
# weekday) with the number of days the bridge is allowed to span. Matching on
# weekday alone made a Friday and a Monday ten days later consecutive, so one
# Friday and one Monday a fortnight apart read as a two-day streak.
WEEKEND_BRIDGE_DAYS = {
    (4, 0): 3,  # Friday -> Monday, over Saturday and Sunday
    (5, 0): 2,  # Saturday -> Monday, over Sunday
    (4, 6): 2,  # Friday -> Sunday, over Saturday
}


def _bridges_a_weekend(previous_date, current_date) -> bool:
    expected_gap = WEEKEND_BRIDGE_DAYS.get(
        (previous_date.weekday(), current_date.weekday()))
    return expected_gap is not None and \
        (current_date - previous_date).days == expected_gap


def calc_repeat_partners(sessions: pd.DataFrame) -> int:
    # value_counts() drops nulls, so unmatched sessions can't group together
    # into one phantom repeat partner
    partner_session_counts = sessions['partner_id'].value_counts()
    return len(partner_session_counts[partner_session_counts > 1])


def calc_curr_streak(sessions: pd.DataFrame,
                     period_type: Literal["D", "W", "M"],
                     local_timezone: str,
                     weekend_breaks_daily_streak: bool = False,
                     week_start: WeekStartDay = "monday") \
        -> int:
    '''
    Calculate either daily, weekly, or monthly session streak in recent
    periods. A recent streak is defined as the number of consecutive periods
    most recently with at least one session.

    Not having a session today/this week/this month does not break the streak,
    but having it does increase the streak.

    Parameters
    ----------
    sessions : pd.DataFrame
        A DataFrame containing all completed sessions.
    period : Literal["D", "W", "M"]
        The period to calculate the streak for. D for daily, W for weekly, M
        for monthly.
    week_start : WeekStartDay
        Only used for weekly streaks. Either "sunday" or "monday".

    Returns
    -------
    int
        The calculated streak corresponding to the period.
    '''
    sessions = sessions.copy()

    # For weekly periods, use custom week anchor based on week_start preference
    if period_type == "W":
        # W-SUN = week ending Sunday (starts Monday)
        # W-SAT = week ending Saturday (starts Sunday)
        week_anchor = "SUN" if week_start == "monday" else "SAT"
        period_freq = f"W-{week_anchor}"
        sessions['period'] = sessions['start_time'].dt.to_period(period_freq)
        curr_period = get_naive_local_today(local_timezone).to_period(period_freq)
    else:
        sessions['period'] = sessions['start_time'].dt.to_period(period_type)
        curr_period = get_naive_local_today(local_timezone).to_period(period_type)
        period_freq = period_type

    recently_completed_period = (curr_period - 1)

    period_range_lifetime = pd.period_range(
        start=sessions['period'].min(), end=recently_completed_period,
        freq=period_freq)

    periods_with_session = set(sessions['period'])

    period_streak = 0
    for period in reversed(period_range_lifetime):
        if period in periods_with_session:
            period_streak += 1
        else:
            if not weekend_breaks_daily_streak and period_type == "D":
                if period.to_timestamp().weekday() > 4:
                    continue
            break

    if curr_period in periods_with_session:
        period_streak += 1

    return period_streak


def calc_max_daily_streak(sessions: pd.DataFrame,
                          weekend_breaks_daily_streak: bool = False) \
        -> dict:
    '''
    Calculate the max daily session streak count and date range.

    Parameters
    ----------
    sessions : pd.DataFrame
        A DataFrame containing all completed sessions.
    weekend_breaks_daily_streak : bool
        Whether the daily streak should be broken by weekends.

    Returns
    -------
    dict
        A dictionary containing the max daily session streak count, and the
        start and end dates of the streak.
    '''
    # Create a modified DataFrame with only unique dates of the sessions
    sessions = sessions.copy()

    sessions['start_date'] = sessions['start_time'].dt.date
    sessions = sessions.groupby(
        'start_date').size().reset_index(name='count')

    max_streak = 0
    max_streak_start = None
    max_streak_end = None
    current_streak = 1
    current_streak_start = sessions['start_date'].iloc[0]

    for i in range(1, len(sessions)):
        current_date = sessions['start_date'].iloc[i]
        previous_date = sessions['start_date'].iloc[i - 1]

        # Increment the streak for consecutive days
        if current_date == previous_date + pd.Timedelta(days=1):
            current_streak += 1
        # If weekend doesn't break the streak, increment the streak if there
        # are sessions on one or none of the weekend days
        elif not weekend_breaks_daily_streak and \
                _bridges_a_weekend(previous_date, current_date):
            current_streak += 1
        else:
            if current_streak > max_streak:
                max_streak = current_streak
                max_streak_start = current_streak_start
                max_streak_end = previous_date

            current_streak = 1
            current_streak_start = current_date

    # Final check in case the max streak is at the end of the dataframe
    if current_streak > max_streak:
        max_streak = current_streak
        max_streak_start = current_streak_start
        max_streak_end = sessions['start_date'].iloc[-1]

    return {
        'count': max_streak,
        'date_range': [
            max_streak_start,
            max_streak_end
        ]
    }


def _one_year_calendar_window(local_timezone: str,
                              week_start: WeekStartDay) -> tuple:
    '''
    The Nivo TimeRange calendar's one-year window: from the start of the week
    containing "one year ago" through tomorrow (Nivo's "to" is exclusive).
    Shared by calc_heatmap_data and calc_time_heatmap_data so the two
    calendars always cover the same days.

    Returns
    -------
    tuple
        (window_start, tomorrow), both tz-naive local timestamps.
    '''
    # start_time is naive local, so the window has to be anchored to the user's
    # day. pd.Timestamp.today() is the server's clock -- UTC on Vercel -- which
    # both slides the window for anyone outside that timezone and, because it
    # keeps the current time of day, clips sessions earlier on the first day
    today = get_naive_local_today(local_timezone).normalize()

    # Nivo TimeRange calendar component's 'to' date is exclusive, so we need to
    # add one day to the current date
    tomorrow = today + pd.DateOffset(days=1)

    # Calculate the start of the week one year ago based on week_start preference
    one_year_ago = tomorrow - pd.DateOffset(years=1)
    if week_start == "sunday":
        # Sunday = 6 in weekday(), shift so Sunday = 0
        days_to_week_start = (one_year_ago.weekday() + 1) % 7
    else:  # monday
        days_to_week_start = one_year_ago.weekday()
    window_start = one_year_ago - pd.DateOffset(days=days_to_week_start)

    return window_start, tomorrow


def calc_heatmap_data(sessions: pd.DataFrame,
                      local_timezone: str,
                      week_start: WeekStartDay = "monday") -> dict:
    '''
    Prepare data for the Nivo TimeRange calendar component

    Parameters
    ----------
    sessions : pd.DataFrame
        A DataFrame containing all completed sessions.
    local_timezone : str
        The user's IANA timezone, used to anchor the one-year window to their
        calendar days.
    week_start : WeekStartDay
        Either "sunday" or "monday". Determines the first day of the week
        for the heatmap display.

    Returns
    -------
    dict
        A dictionary containing data for the "from", "to", and "data" props of
        the Nivo TimeRange calendar component, as well as the total number of
        sessions in the past year.
    '''
    window_start, tomorrow = _one_year_calendar_window(
        local_timezone, week_start)

    sessions = sessions.copy()

    sessions = sessions[
        (sessions['start_time'] >= window_start) &
        (sessions['start_time'] <= tomorrow)
    ]

    # Prepare data for the Nivo TimeRange calendar component
    sessions['start_date_str'] = \
        sessions['start_time'].dt.strftime('%Y-%m-%d')
    heatmap_data = sessions.groupby('start_date_str').size()
    heatmap_data = heatmap_data.reset_index()
    heatmap_data.columns = ['day', 'value']  # expected by Nivo calendar
    heatmap_data = heatmap_data.to_dict(orient='records')

    past_year_sessions = len(sessions)

    return {
        "from": window_start.strftime('%Y-%m-%d'),
        "to": tomorrow.strftime('%Y-%m-%d'),
        "data": heatmap_data,
        "past_year_sessions": past_year_sessions
    }


def calc_time_heatmap_data(sessions: pd.DataFrame,
                           local_timezone: str,
                           week_start: WeekStartDay = "monday") -> dict:
    '''
    Same as calc_heatmap_data, but each day's value is the total time spent in
    sessions that day (in decimal hours) rather than a session count.

    Parameters
    ----------
    sessions : pd.DataFrame
        A DataFrame containing all completed sessions.
    local_timezone : str
        The user's IANA timezone, used to anchor the one-year window to their
        calendar days.
    week_start : WeekStartDay
        Either "sunday" or "monday". Determines the first day of the week
        for the heatmap display.

    Returns
    -------
    dict
        A dictionary containing data for the "from", "to", and "data" props of
        the Nivo TimeRange calendar component, as well as the total hours
        spent in sessions in the past year.
    '''
    window_start, tomorrow = _one_year_calendar_window(
        local_timezone, week_start)

    sessions = sessions.copy()

    sessions = sessions[
        (sessions['start_time'] >= window_start) &
        (sessions['start_time'] <= tomorrow)
    ]

    sessions['start_date_str'] = \
        sessions['start_time'].dt.strftime('%Y-%m-%d')
    daily_duration = sessions.groupby('start_date_str')['duration'].sum()
    heatmap_data = daily_duration.reset_index()
    heatmap_data.columns = ['day', 'value']  # expected by Nivo calendar
    heatmap_data['value'] = heatmap_data['value'].apply(ms_to_h_decimal)
    heatmap_data = heatmap_data.to_dict(orient='records')

    past_year_hours = ms_to_h_decimal(sessions['duration'].sum())

    return {
        "from": window_start.strftime('%Y-%m-%d'),
        "to": tomorrow.strftime('%Y-%m-%d'),
        "data": heatmap_data,
        "past_year_hours": past_year_hours
    }


def calc_chart_data_by_range(sessions: pd.DataFrame,
                             start_date: np.datetime64,
                             end_date: np.datetime64,
                             period_format: str,
                             strftime_format: str,
                             week_start: WeekStartDay = "monday") -> List[Dict[str, Any]]:
    sessions = sessions.copy()

    # For weekly periods, use custom week anchor based on week_start preference
    # W-SUN = week ending Sunday (starts Monday)
    # W-SAT = week ending Saturday (starts Sunday)
    if period_format == "W":
        week_anchor = "SUN" if week_start == "monday" else "SAT"
        actual_period_format = f"W-{week_anchor}"
    else:
        actual_period_format = period_format

    # Handle empty sessions case
    if len(sessions) > 0:
        # Format the start_time to the specified period
        sessions['start_period_str'] = sessions['start_time'].dt.to_period(actual_period_format).apply(
            lambda r: r.start_time.strftime('%Y-%m-%d'))

        pivot_df: pd.DataFrame = pd.pivot_table(sessions,
                                                index='start_period_str',
                                                columns='duration',
                                                aggfunc='size',
                                                fill_value=0)
        pivot_df = pivot_df.reset_index()
    else:
        # Create empty DataFrame with proper structure
        pivot_df = pd.DataFrame(columns=['start_period_str'])

    pivot_df.columns.name = None

    # Add columns for durations that had no sessions
    for duration in [1500000, 3000000, 4500000]:
        if duration not in pivot_df.columns:
            pivot_df[duration] = 0
    pivot_df.rename(columns={1500000: '25m',
                             3000000: '50m',
                             4500000: '75m'}, inplace=True)

    # Add rows for periods that had no sessions
    period_range = pd.period_range(
        start=start_date, end=end_date, freq=actual_period_format)
    period_range_str = period_range.to_timestamp().strftime('%Y-%m-%d')

    # Safely check for missing periods
    if 'start_period_str' in pivot_df.columns and len(pivot_df) > 0:
        missing_periods = [
            period for period in period_range_str if period not in pivot_df['start_period_str'].values]
    else:
        missing_periods = list(period_range_str)

    missing_period_df = pd.DataFrame({'start_period_str': missing_periods})
    pivot_df = pd.concat([pivot_df, missing_period_df],
                         ignore_index=True).fillna(0)

    pivot_df = pivot_df.sort_values('start_period_str')

    # Format the period string for display
    pivot_df['start_period_str'] = pd.to_datetime(
        pivot_df['start_period_str']).dt.strftime(strftime_format)

    return pivot_df.to_dict(orient='records')


def calc_chart_data_by_hour(sessions: pd.DataFrame) -> List[Dict[str, Any]]:
    sessions = sessions.copy()

    # Format start_time to hourly intervals
    sessions['start_time_hour'] = sessions['start_time'].dt.strftime(
        '%I %p').str.lstrip('0')

    pivot_df: pd.DataFrame = pd.pivot_table(sessions,
                                            index='start_time_hour',
                                            columns='duration',
                                            aggfunc='size',
                                            fill_value=0)
    pivot_df = pivot_df.reset_index()
    pivot_df.columns.name = None

    # Add columns for durations that had no sessions
    for duration in [1500000, 3000000, 4500000]:
        if duration not in pivot_df.columns:
            pivot_df[duration] = 0
    pivot_df.rename(columns={1500000: '25m',
                             3000000: '50m',
                             4500000: '75m'}, inplace=True)

    # Add rows for missing hourly intervals that had no sessions
    today = pd.Timestamp('today').normalize()
    time_range = pd.date_range(start=today, end=today + pd.Timedelta(
        days=1) - pd.Timedelta(minutes=1), freq='h').strftime('%I %p').str.lstrip('0')
    missing_times = [time for time in time_range
                     if time not in pivot_df['start_time_hour'].values]
    missing_time_df = pd.DataFrame({'start_time_hour': missing_times})
    pivot_df = pd.concat([pivot_df, missing_time_df],
                         ignore_index=True).fillna(0)

    # Sort smartly
    pivot_df['start_time_hour'] = pd.to_datetime(
        pivot_df['start_time_hour'], format='%I %p').dt.strftime('%I %p').str.lstrip('0')
    pivot_df['start_time_hour'] = pd.Categorical(
        pivot_df['start_time_hour'], time_range)
    pivot_df = pivot_df.sort_values('start_time_hour')

    return pivot_df.to_dict(orient='records')


def calc_history_data(sessions: pd.DataFrame, local_timezone: str,
                      head: int = None):
    '''Converts the sessions DataFrame into a list of dictionaries containing
    the data for the history table.

    Parameters
    ----------
    sessions : pd.DataFrame
        A DataFrame containing all completed sessions.
    local_timezone : str
        The user's IANA timezone, used to decide which sessions are still in
        the future.

    Returns
    -------
    List[Dict[str, Any]]
        A list of dictionaries containing the data for the history table:

        session_id : str
            The session UUID generated by Focusmate.
        date: str
            The date of the session in the format 'MMM DD, YYYY'.
        time: str
            The time of the session in the format 'HH:MM AM/PM'.
        duration_minutes: int
            The duration of the session in minutes.
        on_time: bool
            Whether the session started on time, i.e., joined_at is within
            ON_TIME_GRACE_SECONDS of when the session became joinable --
            its start, or its booking when that came later.
        completed: bool
            Whether the session was completed.
        session_title: str
            The title of the session.
    '''
    if sessions.empty:
        return []

    sessions = sessions.copy()

    sessions = sessions.sort_values('start_time', ascending=False)

    sessions['date'] = sessions['start_time'].dt.strftime(
        '%a, %b %d, %Y')
    # start_time is naive local time, so "now" has to be the user's local now.
    # pd.Timestamp.now() is the server's clock -- UTC on Vercel -- which hides
    # just-finished sessions east of UTC and shows unstarted ones west of it
    sessions = sessions[sessions['start_time']
                        < get_naive_local_today(local_timezone)]

    if head:
        sessions = sessions.head(head)

    sessions['time'] = sessions['start_time'].dt.strftime('%I:%M %p')
    sessions['duration_minutes'] = sessions['duration'] / 60000
    sessions['on_time'] = (
        sessions['joined_at'] - joinable_from(sessions)) \
        <= pd.Timedelta(seconds=ON_TIME_GRACE_SECONDS)
    sessions['session_title'] = sessions['session_title'].replace(
        to_replace='^$|^None$', value='N/A', regex=True)

    sessions.drop(columns=['duration', 'requested_at',
                           'joined_at', 'start_time', 'partner_id'], inplace=True)

    return sessions.to_dict(orient='records')


def calc_duration_pie_data(sessions: pd.DataFrame):
    return [
        {
            "duration": label,
            "amount": len(bucket),
            "hours": ms_to_h_decimal(bucket['duration'].sum()),
        }
        for label, bucket in (
            ("25m", sessions[sessions['duration'] == m_to_ms(25)]),
            ("50m", sessions[sessions['duration'] == m_to_ms(50)]),
            ("75m", sessions[sessions['duration'] == m_to_ms(75)]),
        )
    ]


def calc_punctuality_pie_data(sessions: pd.DataFrame):
    sessions = sessions.copy()

    sessions.loc[:, 'join_start_diff'] = (
        sessions['joined_at'] - joinable_from(sessions)).dt.total_seconds()

    avg_join_start_diff = sessions['join_start_diff'].mean()
    median_join_start_diff = sessions['join_start_diff'].median()

    late_s = ON_TIME_GRACE_SECONDS

    return {
        "data": [
            {
                "punctuality": label,
                "amount": len(bucket),
                "hours": ms_to_h_decimal(bucket['duration'].sum()),
            }
            for label, bucket in (
                ("On time", sessions[sessions['join_start_diff'] <= late_s]),
                ("Late", sessions[sessions['join_start_diff'] > late_s]),
            )
        ],
        "avg": format_seconds(avg_join_start_diff),
        "median": format_seconds(median_join_start_diff)
    }


def format_seconds(seconds: float) -> str:
    if pd.isna(seconds):
        return "N/A"

    seconds = round(seconds)
    punctuality = "early" if seconds <= 0 else "late"
    seconds = abs(seconds)

    if seconds <= 60:
        return f"{seconds}s {punctuality}"
    minutes = seconds // 60
    seconds = round(seconds % 60)
    return f"{minutes}m {seconds}s {punctuality}"


def calc_cumulative_sessions_chart(sessions: pd.DataFrame) -> List[Dict[str, Any]]:
    sessions = sessions.copy()

    # Extract the date part from start_time
    sessions['start_date'] = sessions['start_time'].dt.date

    # Pivot the DataFrame to have durations as columns
    pivot_df = pd.pivot_table(sessions,
                              index='start_date',
                              columns='duration',
                              aggfunc='size',
                              fill_value=0)
    pivot_df = pivot_df.reset_index()
    pivot_df.columns.name = None

    # Create a full date range
    full_date_range = pd.date_range(start=pivot_df['start_date'].min(),
                                    end=pivot_df['start_date'].max())

    # Reindex to include all dates in the range, filling missing dates with 0
    pivot_df = pivot_df.set_index('start_date').reindex(
        full_date_range, fill_value=0).reset_index()
    pivot_df.rename(columns={'index': 'start_date'}, inplace=True)

    # Format the start_date for display
    pivot_df['start_date'] = pd.to_datetime(
        pivot_df['start_date']).dt.strftime('%b %-d, %Y')

    # Calculate cumulative sum for each duration column
    for duration in pivot_df.columns[1:]:
        pivot_df[duration] = pivot_df[duration].cumsum()

    # rename the duration columns
    pivot_df.rename(columns={1500000: '25m',
                             3000000: '50m',
                             4500000: '75m'}, inplace=True)

    return pivot_df.to_dict(orient='records')


def calc_daily_record(sessions: pd.DataFrame) -> Dict[str, Any]:
    sessions = sessions.copy()
    sessions['start_date'] = sessions['start_time'].dt.date
    daily_duration = sessions.groupby('start_date')['duration'].sum()
    return {
        'date': daily_duration.idxmax().strftime('%b %-d, %Y'),
        'duration': ms_to_h_decimal(daily_duration.max())
    }
