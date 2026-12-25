import { loadPyodide } from 'pyodide'
import { runPython } from './python'

let py: ReturnType<typeof loadPyodide> | undefined
onmessage = async ({ data }) => {
  try {
    py ??= loadPyodide({ indexURL: data.indexURL })
    postMessage({ done: await runPython(await py, data.job, () => postMessage({ started: true })) })
  } catch (e) {
    postMessage({ broken: String(e) })
  }
}
