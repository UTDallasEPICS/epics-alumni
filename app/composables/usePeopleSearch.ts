// searchQuery stores People page search term.
// profileType stores selected alum/student filter.
// useState keeps these values shared across components.

export const usePeopleSearch = () => {
  const searchQuery = useState('peopleSearchQuery', () => '')
  const profileType = useState('peopleProfileType', () => '')

  return {
    searchQuery,
    profileType,
  }
}
