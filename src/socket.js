import { io } from 'socket.io-client'

let socket

export function getSocket() {
  if (!socket) socket = io({ transports: ['websocket', 'polling'] })
  return socket
}

export function playerToken(code) {
  return localStorage.getItem(`quizrush:player:${code}`)
}

export function savePlayerToken(code, token) {
  localStorage.setItem(`quizrush:player:${code}`, token)
}

export function hostToken(code) {
  return localStorage.getItem(`quizrush:host:${code}`)
}

export function saveHostToken(code, token) {
  localStorage.setItem(`quizrush:host:${code}`, token)
}

export function newToken() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}
