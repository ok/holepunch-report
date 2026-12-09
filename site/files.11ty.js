// Writes the feeds and the search index prepared in lib/report.js.
export default class {
  data () {
    return { pagination: { data: 'report.files', size: 1, alias: 'file' }, permalink: (data) => data.file.path, eleventyExcludeFromCollections: true, layout: false }
  }

  render (data) { return data.file.body }
}
