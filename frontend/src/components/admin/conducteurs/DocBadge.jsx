

function DocBadge({ valide }) {
  if (valide === null || valide === undefined) return <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded-full">Non vérifié</span>;
  if (valide === 1 || valide === true) return <span className="text-xs px-1.5 py-0.5 bg-green-100 text-green-700 rounded-full">✓ Valide</span>;
  return <span className="text-xs px-1.5 py-0.5 bg-red-100 text-red-700 rounded-full">✗ Refusé</span>;
}

export default DocBadge;
