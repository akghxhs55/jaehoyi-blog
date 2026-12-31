import { FiMoon, FiSun } from "react-icons/fi"
import useScheme from "src/hooks/useScheme"

const ThemeToggle: React.FC = () => {
  const [scheme, setScheme] = useScheme()
  const Icon = scheme === "light" ? FiSun : FiMoon
  const nextScheme = scheme === "light" ? "dark" : "light"

  return (
    <button
      type="button"
      aria-label={`Switch to ${nextScheme} mode`}
      onClick={() => setScheme(nextScheme)}
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  )
}

export default ThemeToggle
