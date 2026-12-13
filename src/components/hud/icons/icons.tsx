import type { ReactNode, SVGProps } from 'react';

/**
 * The HUD's icons: a 16 × 16 box, drawn with a 1.5 px line in the text
 * colour, so they all share size, weight and centre.
 */
const Icon = ({
  children,
  ...props
}: SVGProps<SVGSVGElement> & { children: ReactNode }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    focusable="false"
    {...props}
  >
    {children}
  </svg>
);

type IconProps = SVGProps<SVGSVGElement>;

export const SearchIcon = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="7" cy="7" r="4.25" />
    <path d="M10.25 10.25 13.5 13.5" />
  </Icon>
);

/** Four corners pointing out. */
export const ExpandIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
  </Icon>
);

/** Four corners pointing in. */
export const CollapseIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5" />
  </Icon>
);

/** Points up; rotate it for the other directions. */
export const ChevronIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="m4.5 10 3.5-3.5 3.5 3.5" />
  </Icon>
);

export const CheckIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="m3.5 8.5 3 3 6-7" />
  </Icon>
);

/** An open eye: show the interface. */
export const EyeIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M1.75 8S4.25 3.5 8 3.5 14.25 8 14.25 8 11.75 12.5 8 12.5 1.75 8 1.75 8Z" />
    <circle cx="8" cy="8" r="2" />
  </Icon>
);

/** The eye crossed out: hide the interface. */
export const EyeOffIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M6.2 3.75A5.9 5.9 0 0 1 8 3.5c3.75 0 6.25 4.5 6.25 4.5a11 11 0 0 1-1.6 2.15M4.3 4.95C2.75 6.1 1.75 8 1.75 8S4.25 12.5 8 12.5a5.8 5.8 0 0 0 3.15-.95" />
    <path d="M6.6 6.6a2 2 0 0 0 2.8 2.8" />
    <path d="m2.5 2.5 11 11" />
  </Icon>
);
