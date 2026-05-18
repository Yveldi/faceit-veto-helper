import { useEffect, useState } from 'react'
import './LookupResults.css'
import { useNavigate } from 'react-router'
import PlayerCard from '../../components/PlayerCard/PlayerCard'
import { faceitAPI, fetchWithRetry } from '../../utils'
import LoadingDot from '../../components/LoadingDot/LoadingDot'

export default function LookupResults(props) {
    const [results, setResults] = useState(null)
    const navigate = useNavigate()
    useEffect(() => {
        setResults(null)
        if (props.username && props.username.length > 1) {
            fetchWithRetry(`${faceitAPI}/searcher/v1/players?${new URLSearchParams({
                limit: 6,
                query: props.username
            })}`)
                .then(res => res.json())
                .then(data => data.payload)
                .then(outcome => {
                    if (!outcome || outcome.length < 1) {
                        setResults("No users or matchrooms were found.")
                        return
                    }
                    if (outcome.length === 1 || outcome[0].nickname === props.username) {
                        navigate(`u/${outcome[0].nickname}`)
                    }
                    else setResults(outcome)
                }
                )
        }

    }
        , [props.username]
    )
    if (!props.username) return null
    if (!results && props.username.length > 1) return (<LoadingDot />)
    if (props.username.length < 2) return (<div className="errorMsg center-self" >✖ Please provide at least 2 characters.</div>)
    if (results === "No users or matchrooms were found.") return (<div className="errorMsg center-self" >✖ {results}</div>)
    if (!results) return null
    return (
        // {!results && props.username.length > 1 && (<div id="loadingDot" className="mono"><span className="flashing">•</span> Loading...</div>)}
        //  {props.username.length < 2 && <div className="errorMsg center-self" >✖ Please provide at least 2 characters.</div>}
        <div id="resultsContainer">
            {results.map(player =>
                <PlayerCard
                    player={player}
                    key={player.id}
                    onClick={() => navigate(`/u/${player.nickname}`)}
                />
            )}
        </div>
    )
}
//https://faceit-api-proxy.bw-dev.workers.dev/searcher/v1/players?limit=20&offset=0&query=aaaa
//https://faceit-api-proxy.bw-dev.workers.dev/users/v1/nicknames/yveldi