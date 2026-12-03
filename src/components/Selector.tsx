import React, { useId, useState } from "react";
import {
  Box,
  Chip,
  Dialog,
  Drawer,
  Fab,
  FormControlLabel,
  IconButton,
  List,
  ListItem,
  Switch,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { CheckIcon, CloseIcon, TuneIcon } from "./icons";
import { m3, shape } from "../theme";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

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

/**
 * A floating button showing the current nusach. It opens the nusach and
 * language choices: a bottom sheet on phones, a dialog on wider screens. Both
 * are modal: focus stays inside, Escape or a tap outside closes, and focus
 * goes back to the button.
 */
export function Selector(props: Props) {
  const { nusachimOptions, selectedNusach } = props;
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up("sm"), { noSsr: true });
  const reducedMotion = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const panelId = useId();
  const headingId = useId();

  const nusachLabel =
    nusachimOptions.find((o) => o.value === selectedNusach)?.label ??
    selectedNusach;
  const transitionDuration = reducedMotion ? 0 : undefined;
  const panel = <Panel {...props} headingId={headingId} onClose={close} />;

  return (
    <>
      <Fab
        variant="extended"
        color="primary"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        sx={{
          position: "fixed",
          right: {
            xs: `calc(${theme.spacing(2)} + env(safe-area-inset-right))`,
            sm: `calc(${theme.spacing(3)} + env(safe-area-inset-right))`,
          },
          bottom: {
            xs: `calc(${theme.spacing(2)} + env(safe-area-inset-bottom))`,
            sm: `calc(${theme.spacing(3)} + env(safe-area-inset-bottom))`,
          },
        }}
      >
        <TuneIcon />
        <span>
          <Box component="span" sx={{ fontWeight: 400 }}>
            Nusach
          </Box>{" "}
          {nusachLabel}
        </span>
      </Fab>

      <Drawer
        anchor="bottom"
        open={open && !wide}
        onClose={close}
        transitionDuration={transitionDuration}
        slotProps={{
          paper: {
            id: panelId,
            role: "dialog",
            "aria-modal": true,
            "aria-labelledby": headingId,
            sx: {
              borderTopLeftRadius: shape.extraLarge,
              borderTopRightRadius: shape.extraLarge,
              px: 3,
              pt: 1.5,
              pb: `calc(${theme.spacing(3)} + env(safe-area-inset-bottom))`,
            },
          },
        }}
      >
        {/* The bottom sheet's drag-handle look */}
        <Box
          aria-hidden="true"
          sx={{
            width: 32,
            height: 4,
            mx: "auto",
            mb: 1,
            borderRadius: 2,
            bgcolor: m3.outline,
          }}
        />
        {panel}
      </Drawer>

      <Dialog
        open={open && wide}
        onClose={close}
        fullWidth
        maxWidth="xs"
        aria-labelledby={headingId}
        transitionDuration={transitionDuration}
        slotProps={{ paper: { id: panelId, sx: { p: 3 } } }}
      >
        {panel}
      </Dialog>
    </>
  );
}

const headingSx = {
  m: 0,
  fontSize: "body1.fontSize",
  fontWeight: 600,
  color: "text.secondary",
} as const;

function Panel({
  nusachimOptions,
  selectedNusach,
  setNusach,
  languageToggles,
  toggleLanguage,
  headingId,
  onClose,
}: Props & { headingId: string; onClose: VoidFunction }) {
  const languagesId = useId();

  return (
    <Box sx={{ textAlign: "left" }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: 1,
        }}
      >
        <Typography component="h2" id={headingId} sx={headingSx}>
          Nusach
        </Typography>
        <IconButton edge="end" aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      {/* Equal-width chips in a grid: two columns on a phone, and the
          check mark never makes them reflow */}
      <Box
        role="group"
        aria-labelledby={headingId}
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(136px, 1fr))",
          gap: 1,
        }}
      >
        {nusachimOptions.map(({ value, label }) => {
          const selected = value === selectedNusach;
          return (
            <Chip
              key={value}
              label={label}
              onClick={() => setNusach(value)}
              aria-pressed={selected}
              variant={selected ? "filled" : "outlined"}
              color={selected ? "primary" : "default"}
              icon={selected ? <CheckIcon /> : undefined}
              sx={{
                width: "100%",
                fontWeight: selected ? 600 : 400,
                "& .MuiChip-icon": { color: "inherit" },
              }}
            />
          );
        })}
      </Box>

      {languageToggles.length > 0 && (
        <Box component="section" aria-labelledby={languagesId} sx={{ mt: 3 }}>
          <Typography component="h2" id={languagesId} sx={headingSx}>
            Also show
          </Typography>
          <List disablePadding>
            {languageToggles.map(({ value, label, on }) => (
              <ListItem key={value} disablePadding>
                <FormControlLabel
                  label={label}
                  labelPlacement="start"
                  control={
                    <Switch
                      checked={on}
                      onChange={() => toggleLanguage(value)}
                      // Line the track up with the sheet's edge
                      sx={{ mr: -1 }}
                    />
                  }
                  sx={{
                    m: 0,
                    width: "100%",
                    minHeight: 56,
                    justifyContent: "space-between",
                  }}
                />
              </ListItem>
            ))}
          </List>
        </Box>
      )}
    </Box>
  );
}
