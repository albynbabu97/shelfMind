// Use a monotonic clock so changing the system date cannot arm an exit.
export function createExitGuard() {
  let pressedAt: number | undefined;
  return (now: number) => {
    if (
      pressedAt !== undefined &&
      now >= pressedAt &&
      now - pressedAt <= 2000
    ) {
      pressedAt = undefined;
      return true;
    }
    pressedAt = now;
    return false;
  };
}
