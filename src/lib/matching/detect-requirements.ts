const skillTerms = ["Python","JavaScript","TypeScript","Node.js","React","Next.js","Java","C++","SQL","PostgreSQL","MongoDB","FastAPI","Django","Flask","Machine Learning","Deep Learning","LLM","RAG","LangChain","Docker","Kubernetes","AWS","Azure","GCP","Git","Linux","REST API","GraphQL","Redis","PyTorch","TensorFlow","scikit-learn","Pandas","NumPy"];

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\value.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")");
const preferredSignals = /\\b(preferred|nice[- ]to[- ]have|desirable|a plus|bonus|advantageous|ideally|would be beneficial)\\b/i;
const requiredSignals = /\\b(required|must[- ]have|mandatory|essential|minimum requirement)\\b/i;

export function detectJobRequirements(description: string) {
  const required: string[] = [];
  const preferred: string[] = [];
  const sentences = description.split(/(?<=[.!?;])\\s+|\\n+/);

  for (const term of skillTerms) {
    const matching = sentences.filter(sentence =>
      new RegExp(`(^|[^a-z0-9])${escapeRegex(term)}([^a-z0-9]|$)`, "i").test(sentence),
    );
    if (!matching.length) continue;
    if (matching.some(sentence => requiredSignals.test(sentence))) required.push(term);
    else if (matching.some(sentence => preferredSignals.test(sentence))) preferred.push(term);
    else required.push(term);
  }
  return { required, preferred };
}
