import "./Header.css"
import { NavLink } from "react-router"

export default function Header() {
	return (
		<div className="header">
			<NavLink to="/">
				<span style={{ color: "#ff5500" }}>
					FACEIT
				</span>{" "}
				<span style={{ color: "#e7e8ec" }}>
					Veto Helper
				</span>
			</NavLink>
		</div>
	)
}
