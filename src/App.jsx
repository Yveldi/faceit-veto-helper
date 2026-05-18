import { useState } from "react"
import reactLogo from "./assets/react.svg"
import viteLogo from "./assets/vite.svg"
import heroImg from "./assets/hero.png"
import "./App.css"
import Button from "./components/Button/Button"
import Lookup from "./pages/Lookup/Lookup"
import {
	Route,
	Routes,
	Navigate,
} from "react-router"
import Results from "./pages/Results/Results"
import MatchOverview from "./components/MatchOverview/MatchOverview"
import Header from "./components/Header/Header"
// import RateLimitTimer from "./RateLimitTimer"

function App() {
	const [count, setCount] = useState(0)

	return (
		<>
			<Header />
			<Routes>
				<Route
					path="*"
					element={<Navigate to="/" replace />}
				/>
				<Route path="/" element={<Lookup />} />
				{/* <Route
				path="/ratelimit"
				element={<RateLimitTimer />}
			/> */}
				<Route
					path="/u/:username"
					element={<Results />}
				/>
				<Route
					path="/m/:matchID"
					element={<MatchOverview />}
				/>
			</Routes>
		</>
	)
}

export default App
