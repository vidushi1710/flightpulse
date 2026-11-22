import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

const MAX_OPTIONS = 300;

export function airportLabel(airport) {
  return airport.name ? `${airport.name} (${airport.code})` : airport.code;
}

// Lower is better, null means no match.
function rank(airport, query) {
  const code = airport.code.toLowerCase();
  const name = airport.name.toLowerCase();
  const city = airport.city.toLowerCase();
  const state = airport.state.toLowerCase();

  if (code === query) return 0;
  if (code.startsWith(query)) return 1;
  if (city.startsWith(query) || name.startsWith(query)) return 2;
  if (name.includes(query) || city.includes(query) || `${city} ${state}`.includes(query)) return 3;
  return null;
}

// A searchable airport picker. Choosing an airport only changes the selection;
// it never loads flights by itself.
export default function AirportSelect({
  airports,
  value,
  onChange,
  loading = false,
  allowCustomCode = false,
  id = "airport-select"
}) {
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const selected = airports.find(airport => airport.code === value);
  const selectedLabel = selected ? airportLabel(selected) : value || "";
  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) return airports;
    return airports
      .map(airport => ({ airport, score: rank(airport, q) }))
      .filter(item => item.score !== null)
      .sort((a, b) => a.score - b.score || a.airport.code.localeCompare(b.airport.code))
      .map(item => item.airport);
  }, [airports, q]);

  const shown = results.slice(0, MAX_OPTIONS);

  // In sample mode, let people use any 3-letter code, as the old text box did.
  const customCode =
    allowCustomCode &&
    /^[a-z]{3}$/i.test(query.trim()) &&
    !airports.some(airport => airport.code.toLowerCase() === q)
      ? query.trim().toUpperCase()
      : null;

  const options = customCode
    ? [...shown, { code: customCode, name: "", city: "", state: "", custom: true }]
    : shown;

  function close() {
    setOpen(false);
    setQuery("");
  }

  function openList() {
    if (loading) return;
    const index = airports.findIndex(airport => airport.code === value);
    setActive(Math.min(Math.max(index, 0), MAX_OPTIONS - 1));
    setOpen(true);
  }

  function choose(option) {
    onChange(option.code);
    close();
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) openList();
      else setActive(index => Math.min(index + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (open) setActive(index => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      if (open && options[active]) {
        event.preventDefault();
        choose(options[active]);
      }
    } else if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        close();
      }
    } else if (event.key === "Tab") {
      close();
    }
  }

  // Close when clicking anywhere outside the picker.
  useEffect(() => {
    function onPointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) close();
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Keep the highlighted option visible while using the arrow keys.
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const activeId = open && options[active] ? `${id}-option-${options[active].code}` : undefined;

  return (
    <div className="airport-select" ref={rootRef}>
      <input
        id={id}
        className="airport-input"
        type="text"
        role="combobox"
        autoComplete="off"
        spellCheck={false}
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        disabled={loading}
        value={open ? query : selectedLabel}
        placeholder={
          loading
            ? "Loading airports…"
            : open
              ? selectedLabel || "Search by city, airport name or code"
              : "Choose an airport"
        }
        onFocus={openList}
        onClick={() => !open && openList()}
        onChange={event => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
      />
      <ChevronDown className="airport-chevron" size={18} aria-hidden="true" />

      {open && (
        <ul className="airport-list" id={`${id}-list`} role="listbox" ref={listRef}>
          {options.length === 0 && (
            <li className="airport-empty" role="presentation">
              No airports match “{query.trim()}”.
            </li>
          )}

          {options.map((option, index) => (
            <li
              key={option.custom ? `custom-${option.code}` : option.code}
              id={`${id}-option-${option.code}`}
              role="option"
              aria-selected={option.code === value}
              data-active={index === active}
              className="airport-option"
              onMouseDown={event => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(option)}
            >
              <span className="airport-name">
                {option.custom ? `Use “${option.code}” as the airport code` : airportLabel(option)}
              </span>
              {!option.custom && (option.city || option.state) && (
                <span className="airport-meta">
                  {[option.city, option.state].filter(Boolean).join(", ")}
                </span>
              )}
            </li>
          ))}

          {results.length > MAX_OPTIONS && (
            <li className="airport-empty" role="presentation">
              Showing the first {MAX_OPTIONS} of {results.length}. Keep typing to narrow the list.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}