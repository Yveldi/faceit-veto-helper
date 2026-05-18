import {
	useState,
	useActionState,
	useEffect,
} from "react"
import "./Lookup.css"
import Button from "../../components/Button/Button"
import { SlMagnifier } from "react-icons/sl"
import LookupResults from "../LookupResults/LookupResults"
import { matchID } from "../../utils"
import { useNavigate } from "react-router"

export default function Lookup() {
	const [inputFocused, setInputFocused] =
		useState(true)
	const [nameToSearch, setNameToSearch] =
		useState(null)
	const navigate = useNavigate()
	const handleNameSearch = async (
		_,
		formData,
	) => {
		setNameToSearch(formData.get("idInput"))
	}
	const [state, action, isPending] =
		useActionState(handleNameSearch, null)
	const resultsFromLookup = (
		<LookupResults username={nameToSearch} />
	)
	useEffect(() => {
		if (nameToSearch) {
			const usernameFromUrl =
				nameToSearch.split("/")
			if (usernameFromUrl[5])
				setNameToSearch(usernameFromUrl[5])
		}
		const matchLookup = matchID(nameToSearch)
		if (matchLookup) navigate(`m/${matchLookup}`)
	}, [nameToSearch])
	return (
		<section id="usernameSearchContainer">
			<form
				action={action}
				id="usernameSearch"
				onClick={() =>
					document
						.getElementById("idInput")
						.focus()
				}
				className={
					inputFocused
						? "idDivFocused"
						: "idDivUnfocused"
				}
			>
				<SlMagnifier className="magnifier" />
				<input
					placeholder="Faceit Nickname or Match URL"
					id="idInput"
					name="idInput"
					autoComplete="off"
					autoFocus
					onFocus={() => setInputFocused(true)}
					onBlur={() => setInputFocused(false)}
					// maxLength="20" // Disabled to allow match search
				/>
				<Button isPending={isPending}>
					ANALYZE &nbsp; ➔
				</Button>
			</form>
			{resultsFromLookup}
		</section>
	)
}
