import React from "react";

export function ZippyLogo({
  size = 34,
  showWordmark = true,
  inverse = false,
}: {
  size?: number;
  showWordmark?: boolean;
  inverse?: boolean;
}) {
  return (
    <span className={`za-brand-lockup${inverse ? " is-inverse" : " is-light"}`}>
      <span
        className="za-brand-monogram"
        style={{ width: size, height: size, fontSize: size * 0.78 }}
        aria-hidden="true"
      >
        <span>Z</span><i>A</i>
      </span>
      {showWordmark && (
        <span className="za-brand-wordmark">
          <strong>Zippy<span>aero</span></strong>
          <small>Digital systems studio</small>
        </span>
      )}
    </span>
  );
}
