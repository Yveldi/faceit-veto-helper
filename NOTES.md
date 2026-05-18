dry: don't repeat yourself
yagni: you ain't gonna need it
    Unnecessary future-proofing leads to convoluted code which can require it to be rewritten
TODO:
-http://localhost:5173/m/1-f25b501a-61d4-4e8f-90ea-656425c4879a
    add flag to XK


COLORS:
orange: #ff5500
white: #e7e8ec


${faceitAPI}/users/v1/nicknames/-Macchiato
    Provides everything needed to draw the profile of a user

${faceitAPI}/statistics/v1/cs2/players/cd4b89e4-53a5-42c5-bcda-6ce400b3e8f8/match-rounds
    Provides up to 30 last matches. -- my code also relies on a quirk: it provides the last 90 matches if game_mode argument is also provided.
    ?game_mode=5v5 - Filters it to 5v5 queues
    ?offset_token=2026-04-21T18%3A42%3A23Z - next_offset_token is provided in each file. will provide the last 30 matches without the token parameter
    ?limit=30 - Determines the number of matches to be fetched. Max & default is 30.

${faceitAPI}/match/v2/match/1-d477c8df-16e6-401a-9e5b-307d6e5f4197
    match info.
    payload.maps.map will give every map that was available to vote on, with class_name value under objects named as numbers starting with 0.

${faceitAPI}/stats/v1/stats/users/cd4b89e4-53a5-42c5-bcda-6ce400b3e8f8/games/cs2
    ENCRYPTED data. Not used for now.

${faceitAPI}$/match/v1/matches/groupByState?userId=e8d413b3-867c-4ad4-af24-c6daba09d8b1
    finds matches.
    payload.ONGOING will be null if there are no ongoing matches