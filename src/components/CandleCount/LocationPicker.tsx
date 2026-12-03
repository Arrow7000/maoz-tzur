import React, { FC, useMemo, useState } from "react";
import {
  Autocomplete,
  Box,
  FormControl,
  InputAdornment,
  OutlinedInput,
} from "@mui/material";
import {
  City,
  cityLabel,
  cityLocation,
  searchCities,
} from "../../location/cities";
import type { LocationInfo } from "../../location/types";
import { MyLocationIcon, SearchIcon } from "../icons";
import { InlineButton } from "../InlineButton";

const sameCity = (a: City, b: City) =>
  a.name === b.name && a.country === b.country;

/**
 * Where the lighting time is for, opened in place under it: a city search
 * (the built-in list, no geocoding service, works offline), plus "Use my
 * location" and "Reset to automatic" when they'd change anything.
 */
export const LocationPicker: FC<{
  onPick: (location: LocationInfo) => void;
  onCancel: VoidFunction;
  onUseMyLocation?: VoidFunction;
  onReset?: VoidFunction;
}> = ({ onPick, onCancel, onUseMyLocation, onReset }) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => searchCities(query), [query]);
  // Nothing to list until something's typed
  const listShown = open && query.trim() !== "";

  return (
    <Box
      sx={{
        maxWidth: 340,
        mx: "auto",
        mt: 1,
        textAlign: "left",
        fontSize: "var(--type-caption)",
      }}
    >
      {(onUseMyLocation || onReset) && (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            columnGap: 2,
            px: 0.5,
          }}
        >
          {onUseMyLocation && (
            <InlineButton onClick={onUseMyLocation}>
              <MyLocationIcon sx={{ fontSize: 18 }} />
              Use my location
            </InlineButton>
          )}
          {onReset && (
            <InlineButton onClick={onReset}>Reset to automatic</InlineButton>
          )}
        </Box>
      )}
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
            <OutlinedInput
              id={id}
              {...slotProps.input}
              inputProps={{ ...slotProps.htmlInput, "aria-label": "City" }}
              placeholder="Search for a city"
              autoFocus
              startAdornment={
                <InputAdornment position="start" sx={{ color: "primary.main" }}>
                  <SearchIcon sx={{ fontSize: 20 }} />
                </InputAdornment>
              }
              sx={{ minHeight: 48, fontSize: "var(--type-body)" }}
            />
          </FormControl>
        )}
      />
    </Box>
  );
};
