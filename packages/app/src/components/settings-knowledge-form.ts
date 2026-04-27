export const parseHeaders = (value: string) => {
  const headers = Object.fromEntries(
    value
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .flatMap((line) => {
        const index = line.indexOf(":")
        if (index <= 0) return []
        return [[line.slice(0, index).trim(), line.slice(index + 1).trim()] as const]
      })
      .filter((item) => item[0].length > 0 && item[1].length > 0),
  )
  return Object.keys(headers).length > 0 ? headers : undefined
}

export const stringifyHeaders = (headers?: Record<string, string>) => {
  return Object.entries(headers ?? {})
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n")
}
