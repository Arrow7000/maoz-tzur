import React, { useState } from "react";
import { ButtonRow } from "./ButtonRow";
import "./Selector.css";

export interface LanguageToggle {
  value: ExtraLanguage;
  label: string;
  on: boolean;
}

interface Props {
  selectedNusach: Nusach;
  nusachimOptions: Option<Nusach>[];
  setNusach: Setter<Nusach>;
  /** Only languages some text has; the group is hidden when empty */
  languageToggles: LanguageToggle[];
  toggleLanguage: Setter<ExtraLanguage>;
}

export function Selector({
  nusachimOptions,
  selectedNusach,
  setNusach,
  languageToggles,
  toggleLanguage,
}: Props) {
  const [open, setOpen] = useState(false);
  const toggleOpen = () => setOpen((o) => !o);

  const nusachLabel =
    nusachimOptions.find((o) => o.value === selectedNusach)?.label ??
    selectedNusach;

  return (
    <div className={`Selector Selector--${open ? "open" : "closed"}`}>
      <div className="Selector__panel" id="selector-panel">
        <button
          className="Selector__opener"
          onClick={toggleOpen}
          aria-expanded={open}
          aria-controls="selector-panel"
        >
          <span className="Selector__openerKind">Nusach</span>
          <span className="Selector__openerValue">{nusachLabel}</span>
          <span className="Selector__openerArrow" aria-hidden="true">
            ▾
          </span>
        </button>
        <div className="Selector__group">
          <h2 className="Selector__heading">Nusach</h2>
          <ButtonRow
            options={nusachimOptions}
            type="nusach"
            active={selectedNusach}
            setter={setNusach}
          />
        </div>
        {languageToggles.length > 0 && (
          <div className="Selector__group">
            <h2 className="Selector__heading">Also show</h2>
            <div className="Selector__toggles">
              {languageToggles.map(({ value, label, on }) => (
                <button
                  key={value}
                  role="switch"
                  aria-checked={on}
                  className={`Selector__toggle${on ? " Selector__toggle--on" : ""}`}
                  onClick={() => toggleLanguage(value)}
                >
                  <span className="Selector__switch" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
