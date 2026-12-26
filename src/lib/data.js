import { useCallback } from 'react'
import { QueryClient, useQueries } from '@tanstack/react-query'
import { fetchItems } from '../services/ords'

// Pages share one copy of each table, so moving between them does not load it again.
export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1, retryDelay: 600 } },
})

/** Loads the named ORDS collections. `data` holds the ones that arrived. */
export function useCollections(names) {
  const key = names.join()
  const combine = useCallback(
    (results) => {
      const list = key.split(',')
      return {
        data: Object.fromEntries(list.map((name, i) => [name, results[i].data])),
        ready: results.every((result) => result.data),
        loading: results.some((result) => result.isPending),
        refreshing: results.some((result) => result.isFetching),
        failed: list.filter((name, i) => results[i].isError),
        error: results.find((result) => result.error)?.error.message ?? '',
      }
    },
    [key],
  )
  return useQueries({
    queries: names.map((name) => ({ queryKey: [name], queryFn: () => fetchItems(name) })),
    combine,
  })
}

/** Reads the tables again after a change. A payment also changes its invoice, so none is skipped. */
export const refreshData = () => queryClient.invalidateQueries()
