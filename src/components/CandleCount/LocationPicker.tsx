import React, { FC, useId, useMemo, useState } from "react";
import styled from "styled-components";
import { cityLabel, cityLocation, searchCities } from "../../location/cities";
import type { LocationInfo } from "../../location/types";
import { LinkButton } from "./Button";

const Wrapper = styled.div`
  width: 100%;
  max-width: 360px;
  margin: 0.5em auto 0;
  text-align: left;
`;

const Input = styled.input`
  box-sizing: border-box;
  width: 100%;
  padding: 10px 12px;
  border: none;
  border-radius: 10px;
  background-color: #ddddc8;
  color: #223;
  font-family: "Open Sans", sans-serif;
  font-size: 1rem; /* 16px+ stops iOS zooming in */
`;

const Results = styled.ul`
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
  border-radius: 10px;
  overflow: hidden;
  background-color: #223;
`;

const Result = styled.button`
  display: block;
  width: 100%;
  padding: 10px 12px;
  border: none;
  border-top: 1px solid #334;
  background: none;
  color: #ddddc8;
  font-family: "Open Sans", sans-serif;
  font-size: 1rem;
  text-align: left;
  cursor: pointer;

  &:hover,
  &:focus {
    background-color: #334;
    outline: none;
  }
`;

const Hint = styled.p`
  margin: 6px 2px;
  font-size: 0.9rem;
`;

/** Search the built-in city list: no geocoding service, works offline */
export const LocationPicker: FC<{
  onPick: (location: LocationInfo) => void;
  onCancel: VoidFunction;
}> = ({ onPick, onCancel }) => {
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchCities(query), [query]);
  const id = useId();

  return (
    <Wrapper>
      <label htmlFor={id} className="visuallyhidden">
        Search for a city
      </label>
      <Input
        id={id}
        type="search"
        placeholder="Search for a city"
        autoComplete="off"
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel();
          if (e.key === "Enter" && results[0]) onPick(cityLocation(results[0]));
        }}
      />
      {results.length > 0 && (
        <Results aria-label="Cities">
          {results.map((city) => (
            <li key={`${city.name}|${city.country}`}>
              <Result type="button" onClick={() => onPick(cityLocation(city))}>
                {cityLabel(city)}
              </Result>
            </li>
          ))}
        </Results>
      )}
      <Hint>
        {query.trim() && results.length === 0
          ? "No match. Try the nearest big city. "
          : null}
        <LinkButton type="button" onClick={onCancel}>
          Cancel
        </LinkButton>
      </Hint>
    </Wrapper>
  );
};
