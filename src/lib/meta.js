import { useEffect } from 'react'

const DEFAULT_DESCRIPTION =
  'HORECA Enterprises supplies cleaning chemicals, housekeeping tools, cleaning machines, hygiene and paper products for industries, hospitals and commercial spaces.'

/** Sets the page title and description for the current route. */
export function usePageMeta(title, description = DEFAULT_DESCRIPTION) {
  useEffect(() => {
    document.title = title
    let tag = document.querySelector('meta[name="description"]')
    if (!tag) {
      tag = document.createElement('meta')
      tag.name = 'description'
      document.head.appendChild(tag)
    }
    tag.content = description
  }, [title, description])
}
