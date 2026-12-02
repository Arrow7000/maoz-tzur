/** A little menorah for the console, lit for the 8th night */
export const ASCII_MENORAH = String.raw`
            )
 )  )  )  ) | )  )  )  )
 |  |  |  | | |  |  |  |
 |  |  |  | | |  |  |  |
 \__\__\__\_|_/__/__/__/
            |
            |
       _____|_____
      /___________\
`;

const HAG_SAMEACH = "חג שמח";

/**
 * Greets developers who open the console, and hides a menorah behind typing
 * `maoz` there (a getter, so just evaluating the name prints it).
 */
export function installConsoleGreeting(win: Window = window) {
  console.log(
    "Hi there fellow developer 👋\nCheck out my other projects at https://github.com/Arrow7000"
  );

  if (Object.getOwnPropertyDescriptor(win, "maoz")) return;
  Object.defineProperty(win, "maoz", {
    configurable: true,
    get() {
      console.log(
        `%c${ASCII_MENORAH}%c\n${HAG_SAMEACH}!`,
        "color: #e8c66c; font-family: monospace; line-height: 1.1",
        "color: #ddddc8; font-size: 1.6em; font-weight: bold"
      );
      return `🕎 ${HAG_SAMEACH}`;
    },
  });
}
