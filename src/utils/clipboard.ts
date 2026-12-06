export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    return
  } catch {
    const field = document.createElement('textarea')
    field.value = value
    field.className = 'clipboard-field'
    field.setAttribute('readonly', '')
    const active = document.activeElement
    document.body.append(field)
    try {
      field.select()
      if (!document.execCommand('copy')) throw new Error('Copy unavailable')
    } finally {
      field.remove()
      if (active instanceof HTMLElement) active.focus()
    }
  }
}
