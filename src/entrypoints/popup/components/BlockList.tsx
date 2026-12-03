import { useId, useState } from "react";
import { Icon } from "../icons";

type BlockListProps = {
  caption?: string;
  disabled?: boolean;
  entries: string[];
  label: string;
  onChange: (entries: string[]) => Promise<void>;
  placeholder: string;
};

const same = (first: string, second: string) =>
  first.toLocaleLowerCase() === second.toLocaleLowerCase();

export const BlockList = ({
  caption,
  disabled,
  entries,
  label,
  onChange,
  placeholder,
}: BlockListProps) => {
  const [text, setText] = useState("");
  const [full, setFull] = useState(false);
  const fieldId = useId();
  const problemId = useId();

  const add = async () => {
    const entry = text.replace(/\s+/g, " ").trim();
    if (!entry) return;

    if (entries.some((existing) => same(existing, entry))) {
      setText("");
      return;
    }

    try {
      await onChange([...entries, entry]);
      setText("");
      setFull(false);
    } catch {
      setFull(true);
    }
  };

  const remove = (entry: string) =>
    onChange(entries.filter((existing) => existing !== entry)).then(() =>
      setFull(false),
    );

  return (
    <li className={disabled ? "block-list inactive" : "block-list"}>
      <div className="label">
        <span>
          <label htmlFor={fieldId}>{label}</label>
          {caption && <span className="count">{caption}</span>}
        </span>
      </div>
      <form
        className="field-with-button"
        onSubmit={(event) => {
          event.preventDefault();
          void add();
        }}
      >
        <input
          className="field small"
          id={fieldId}
          aria-describedby={full ? problemId : undefined}
          autoComplete="off"
          disabled={disabled}
          placeholder={placeholder}
          spellCheck={false}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="button small" disabled={disabled}>
          Add
        </button>
      </form>
      {full && (
        <p className="problem" id={problemId} role="alert">
          The block lists are full
        </p>
      )}
      {entries.length > 0 && (
        <ul className="list compact">
          {entries.map((entry) => (
            <li key={entry}>
              <span className="grow ellipsis" title={entry}>
                {entry}
              </span>
              <button
                type="button"
                className="icon-button small"
                aria-label={`Remove ${entry}`}
                disabled={disabled}
                title={`Remove ${entry}`}
                onClick={() => void remove(entry)}
              >
                <Icon name="x" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
};
