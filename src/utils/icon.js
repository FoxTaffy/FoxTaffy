/** "fas fa-heart" → ['fas', 'heart'] для <font-awesome-icon>. */
export const iconPair = (classes) => {
  const parts = classes.split(' ')
  return [parts[0], parts.find(part => part.startsWith('fa-') && part !== 'fa-fw').slice(3)]
}
