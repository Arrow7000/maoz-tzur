import React, { FC, useEffect, useMemo, useRef, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  FormControl,
  InputAdornment,
  InputLabel,
  OutlinedInput,
} from "@mui/material";
import {
  City,
  cityLabel,
  cityLocation,
  searchCities,
} from "../../location/cities";
import type { LocationInfo } from "../../location/types";
import { SearchIcon } from "../icons";

const sameCity = (a: City, b: City) =>
  a.name === b.name && a.country === b.country;

/** Search the built-in city list: no geocoding service, works offline */
export const LocationPicker: FC<{
  onPick: (location: LocationInfo) => void;
  onCancel: VoidFunction;
}> = ({ onPick, onCancel }) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => searchCities(query), [query]);
  // Nothing to list until something's typed
  const listShown = open && query.trim() !== "";
  // Bring the field up the screen, so the list has room to open below it
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  }, []);

  return (
    <Box ref={ref} sx={{ scrollMarginTop: 96, maxWidth: 400, mx: "auto", mt: 2.5, textAlign: "left" }}>
      <Autocomplete<City>
        options={results}
        // searchCities already filtered and ranked them
        filterOptions={(cities) => cities}
        getOptionLabel={cityLabel}
        getOptionKey={(city) => `${city.name}|${city.country}`}
        isOptionEqualToValue={sameCity}
        value={null}
        onChange={(_, city) => city && onPick(cityLocation(city))}
        inputValue={query}
        onInputChange={(_, value, reason) => {
          if (reason !== "reset") setQuery(value);
        }}
        open={listShown}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        // Enter picks the top match
        autoHighlight
        forcePopupIcon={false}
        noOptionsText="No match. Try the nearest big city."
        onKeyDown={(e) => {
          // The first Escape closes the list, the next one the picker
          if (e.key === "Escape" && !listShown) onCancel();
        }}
        // An outlined field built from its parts: TextField would also bundle
        // every Select and input variant
        renderInput={({ id, disabled, fullWidth, size, slotProps }) => (
          <FormControl fullWidth={fullWidth} disabled={disabled} size={size}>
            <InputLabel {...slotProps.inputLabel}>City</InputLabel>
            <OutlinedInput
              id={id}
              {...slotProps.input}
              inputProps={slotProps.htmlInput}
              label="City"
              placeholder="Search for a city"
              autoFocus
              startAdornment={
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              }
            />
          </FormControl>
        )}
      />
      <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 1, mr: -1.5 }}>
        <Button onClick={onCancel}>Cancel</Button>
      </Box>
    </Box>
  );
};
