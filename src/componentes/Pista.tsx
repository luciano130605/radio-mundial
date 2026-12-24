/** Cuenta que existe Shift. Solo se ve en compu, y se va para siempre la primera vez que se usa. */
export function Pista({ vista }: { vista: boolean }) {
  return (
    <p id="pista" className={vista ? '' : 'usada'} aria-hidden={!vista}>
      Con <kbd>Shift</kbd>, tocá una ciudad, arrastrá el globo o agrandalo con la rueda
    </p>
  )
}
