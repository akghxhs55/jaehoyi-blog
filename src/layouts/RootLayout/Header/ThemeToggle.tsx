import { Emoji } from "src/components/Emoji"
import useScheme from "src/hooks/useScheme"

const ThemeToggle: React.FC = () => {
  const [scheme, setScheme] = useScheme()
  const nextScheme = scheme === "light" ? "dark" : "light"

  return (
    <button
      type="button"
      aria-label={`Switch to ${nextScheme} mode`}
      onClick={() => setScheme(nextScheme)}
    >
      <Emoji>{scheme === "light" ? "☀️" : "🌙"}</Emoji>
    </button>
  )
}

export default ThemeToggle
