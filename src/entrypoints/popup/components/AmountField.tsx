import { useEffect, useId, useState } from "react";

type AmountFieldProps<T> = {
  disabled?: boolean;
  format: (value: T) => string;
  label: string;
  onChange: (value: T) => void;
  parse: (text: string) => T | null;
  problem: string;
  value: T;
};

export const AmountField = <T,>({
  disabled,
  format,
  label,
  onChange,
  parse,
  problem,
  value,
}: AmountFieldProps<T>) => {
  const saved = format(value);
  const [text, setText] = useState(saved);
  const [flagged, setFlagged] = useState(false);
  const problemId = useId();

  useEffect(() => {
    setText((current) => {
      const typed = parse(current);

      return typed !== null && format(typed) === saved ? current : saved;
    });
  }, [saved, parse, format]);

  const typed = parse(text);
  const refused = flagged && typed === null;

  const type = (next: string) => {
    setText(next);

    const amount = parse(next);
    if (amount !== null) onChange(amount);
  };

  const settle = () => {
    setFlagged(typed === null);
    if (typed !== null) setText(format(typed));
  };

  return (
    <>
      <label className={disabled ? "inactive" : undefined}>
        {label}
        <input
          className="field small short"
          aria-describedby={refused ? problemId : undefined}
          aria-invalid={refused}
          autoComplete="off"
          disabled={disabled}
          spellCheck={false}
          value={text}
          onBlur={settle}
          onChange={(event) => type(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") settle();
          }}
        />
      </label>
      {refused && (
        <p className="problem" id={problemId} role="alert">
          {problem}
        </p>
      )}
    </>
  );
};
