import './PlayerCard.css'
import FaceitLevel from '../FaceitLevel/FaceitLevel'
import Flag from '../Flag/Flag'
import { TbUserSquareRounded } from "react-icons/tb";
import { useState, useEffect } from 'react';
import { faceitAPI } from '../../utils';

function PlayerAvatar({ player }) {
    const [avatar, setAvatar] = useState(player.avatar)
    // const [imgError, setImgError] = useState(false)
    // useEffect(() => {
    //     async function fixOutdatedAvatar() {
    //         const res = await fetch(`${faceitAPI}/users/v1/nicknames/${player.nickname}`)
    //         const data = await res.json()
    //         setAvatar(data.payload.avatar)
    //         setImgError(false)
    //     }
    //     if (imgError) {
    //         fixOutdatedAvatar()
    //     }
    // }, [imgError])
    if (avatar) return <img className="avatar" src={avatar} />
    return <TbUserSquareRounded className="avatar" />
}

export default function PlayerCard({ player, onClick, elo }) {
    const level = player.games?.[0]?.skill_level ?? player.games?.cs2.skill_level ?? player.gameSkillLevel
    return (
        <div className="PlayerCard" onClick={onClick}>
            <div className="flex a-center">
                <div><PlayerAvatar player={player} /></div>
                <span className="flag"><Flag code={player.country} size="s" /></span>
                <span>{player.nickname}</span>
            </div>
            <div className="skill">
                <span className="level"><FaceitLevel level={level} /></span>
                {elo && <span className="elo">{elo}</span>}
            </div>
        </div>
    )
}

//https://www.faceit.com/api/stats/v1/stats/users/cd4b89e4-53a5-42c5-bcda-6ce400b3e8f8/games/cs2
//-api-proxy.bw-dev.workers.dev/users/v1/nicknames/-Macchiato
//https://www.faceit.com/api/statistics/v1/cs2/players/cd4b89e4-53a5-42c5-bcda-6ce400b3e8f8/match-rounds?game_mode=5v5 - filters it to 5v5 queues
//https://www.faceit.com/api/statistics/v1/cs2/players/cd4b89e4-53a5-42c5-bcda-6ce400b3e8f8/match-rounds?offset_token=2026-04-21T18%3A42%3A23Z - next_offset_token is provided in each file. will provide the last 30 matches without the token parameter

//plan: 