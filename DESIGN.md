# Design

The look is called **Pulse**: your spending drawn as a line, with a peak for every time you spend.
The values are in `src/web/styles/tokens.css`. This file explains how to use them.

## The pulse

- **A peak is always spending.** Income and refunded entries leave the line flat.
- **Peak height uses a square root**, so small purchases stay visible next to rent. A peak shows which amount is larger, not by how much, so the exact amount is always written nearby.
- **Orange is the selected line**: the chosen month on Home.

| Screen | How the pulse is used |
|---|---|
| History | The line runs down the list and breaks between months. Each entry is a peak, filled with its category color |
| Home | One line per month, each in its own row of the same height. Peaks never reach the month above. Touching a row reads a day |

## Color

- The page is near black or near white, following the phone's setting. Text and main buttons are the opposite.
- Orange (`pulse`, and `accent-ink` for text) is for the selected line, links and focus.
- Category colors are only for marks: squares, bars and peaks. The name is always next to them.
- Green is income. Red is for deleting and errors.

## Type

- Geologica, stored in the app so it works offline. Its license is next to the font file.
- Large amounts and screen titles are light. Names and amounts in lists are medium.
- Digits all have the same width, so amounts line up.

## Shape and layout

- Sections are separated by a thin line, not put in cards.
- Corners are nearly square.
- The tab bar and type switch are words. The chosen one is bold. The one exception is Add: a filled square with a +, in the middle of the tab bar.
- Add and Edit fill the screen without the tab bar. Every field is on one scrolling screen, and Save stays above the keyboard.
- On Add, the month's total spent sits under the amount, with the new total in orange while an amount is typed.
- Choosing something never moves the buttons around it.
