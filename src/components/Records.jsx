import { useMemo } from 'react'
import { useCollections } from '../lib/data'
import { addWords } from '../lib/records'
import { useUrl } from '../lib/useUrl'
import Directory from './Directory'
import { Button, Card, LoadingRows, Page, PageHeader, Problem, Rise, Segmented, Swap } from './ui'

const keyOf = (section) => section.endpoint ?? section.key

/**
 * A page made of one or more tables. `sections` describes them, `summary` draws what goes above.
 * A section with a `Page` instead of an `endpoint` draws itself; `adds` names the table its button adds to.
 */
export default function Records({ title, text, sections, summary: Summary }) {
  const [params, change, { open }] = useUrl()
  const config = sections.find((section) => keyOf(section) === params.get('tab')) ?? sections[0]
  const form = config.endpoint ? config : sections.find((section) => section.endpoint === config.adds)
  const names = useMemo(
    () => [...new Set(sections.flatMap((section) => [
      section.endpoint, ...(section.fields ?? []).map((field) => field.source), ...(section.extra ?? []),
    ]).filter(Boolean))],
    [sections],
  )
  const { data, ready, loading, error } = useCollections(names)
  const show = (key) =>
    change({ ...Object.fromEntries([...params.keys()].map((name) => [name, null])), tab: key === keyOf(sections[0]) ? null : key }, {})

  return (
    <Page>
      <PageHeader title={title} sub={text}>
        <Button variant="primary" icon={form.addIcon ?? form.icon} disabled={!ready} onClick={() => open({ tab: form === sections[0] ? null : form.endpoint, new: '1', record: null })}>
          {addWords(form)[0]}
        </Button>
      </PageHeader>
      <Problem error={error} stale={ready} />
      {ready && Summary && <Summary data={data} />}
      {sections.length > 1 && (
        <Rise className="mb-4">
          <Segmented
            id={'tabs-' + title}
            label={title}
            value={keyOf(config)}
            onChange={show}
            items={sections.map((section) => ({ value: keyOf(section), label: section.title, icon: section.icon }))}
          />
        </Rise>
      )}
      {ready && (
        <Swap id={keyOf(config)}>
          {config.endpoint ? <Directory key={config.endpoint} config={config} data={data} /> : <config.Page data={data} />}
        </Swap>
      )}
      {!ready && loading && <Card pad={false}><LoadingRows /></Card>}
    </Page>
  )
}
