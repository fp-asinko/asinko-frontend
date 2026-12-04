'use client'

import { useEffect } from 'react'
import { REVEAL_EVENT } from './comment-fold'

const HASH = /^#(comment-[\w-]+)$/

/** Frames to wait for the router to write a clicked link's hash: a few, the URL changes at once. */
const MAX_FRAMES = 30

/** A plain click on a link to a comment of this same page: its hash, or null. */
function sameDocumentComment(event: MouseEvent): string | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null
  }
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!(link instanceof HTMLAnchorElement) || link.target === '_blank') return null
  const url = new URL(link.href)
  const here = window.location
  const same =
    url.origin === here.origin && url.pathname === here.pathname && url.search === here.search
  return same && HASH.test(url.hash) ? url.hash : null
}

/**
 * A shared comment's link (#comment-{id}, specs/comment-threads CT-12): opens the closed threads
 * around it, takes it into view and tints it for a moment. After the tree in the page, so its
 * folds are listening already. The hash is input from a URL: only the comment pattern is used.
 *
 * A client navigation that only changes the hash (a notification about another comment of the
 * post on screen) writes it with pushState, which fires no hashchange: the click is watched too.
 */
export function CommentAnchor() {
  useEffect(() => {
    let live = true
    function revealOnce(hash: string, frames: number) {
      if (!live) return
      if (window.location.hash === hash) return reveal()
      if (frames > 0) requestAnimationFrame(() => revealOnce(hash, frames - 1))
    }
    function onClick(event: MouseEvent) {
      const hash = sameDocumentComment(event)
      if (hash) requestAnimationFrame(() => revealOnce(hash, MAX_FRAMES))
    }
    function reveal() {
      const id = HASH.exec(window.location.hash)?.[1]
      if (!id) return
      window.dispatchEvent(new CustomEvent(REVEAL_EVENT, { detail: id }))
      // The folds open in the next render: wait for it before scrolling.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const comment = document.getElementById(id)
          if (!comment) return
          comment.scrollIntoView({ block: 'start' })
          comment.focus({ preventScroll: true })
          comment.dataset.flash = ''
          comment.addEventListener('animationend', () => delete comment.dataset.flash, {
            once: true,
          })
        }),
      )
    }
    reveal()
    window.addEventListener('hashchange', reveal)
    document.addEventListener('click', onClick, true)
    return () => {
      live = false
      window.removeEventListener('hashchange', reveal)
      document.removeEventListener('click', onClick, true)
    }
  }, [])
  return null
}
