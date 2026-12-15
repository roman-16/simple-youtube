import { useId } from "react";

export type Caption = {
  link?: { href: string; label: string };
  text: string;
  tone?: "warning";
};

type SwitchProps = {
  "aria-label"?: string;
  caption?: Caption;
  checked: boolean;
  disabled?: boolean;
  label?: string;
  onCheckedChange: (checked: boolean) => void;
};

export const Switch = ({
  "aria-label": ariaLabel,
  caption,
  checked,
  disabled,
  label,
  onCheckedChange,
}: SwitchProps) => {
  const captionId = useId();

  return (
    <label className="switch">
      <input
        type="checkbox"
        aria-describedby={caption ? captionId : undefined}
        aria-label={ariaLabel ?? (caption ? label : undefined)}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onCheckedChange(event.target.checked)}
      />
      <span className="slider" />
      {label &&
        (caption ? (
          <span className="switch-label list-text">
            <span>{label}</span>
            <small
              id={captionId}
              className={caption.tone && `tone-${caption.tone}`}
            >
              {caption.text}
              {caption.link && (
                <>
                  {" "}
                  <a
                    className="button small"
                    href={caption.link.href}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {caption.link.label}
                  </a>
                </>
              )}
            </small>
          </span>
        ) : (
          <span className="switch-label">{label}</span>
        ))}
    </label>
  );
};
