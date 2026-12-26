

//  TOOLTIP RECHARTS PERSONNALISÉ

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#1A2E4A] text-white text-xs px-3 py-2 rounded-lg shadow-xl border border-white/10">
      <p className="font-bold mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.value}</p>
      ))}
    </div>
  );
}

export default CustomTooltip;
