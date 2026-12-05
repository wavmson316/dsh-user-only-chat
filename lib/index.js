/**
 * dsh-user-only-chat — host half.
 *
 * The whole feature lives in the Client half (lib/client.js): one header icon
 * that folds the conversation down to your own messages. Nothing on the Host
 * side has to run, so this half only declares the plugin identity.
 */

export const name = 'dsh-user-only-chat'

export const inject = []

export function apply() {}
