export function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <svg
        viewBox="0 0 36 42"
        className="w-[35px] h-[40px] shrink-0"
        aria-hidden="true"
      >
        <path
          d="M18 2 33 8v13c0 9-8 15-15 19C11 36 3 30 3 21V8Z"
          fill="none"
          stroke="#a5e1bc"
          strokeWidth="2.2"
        />
        <path
          d="M8 21h6l4-8 4 14 4-6h3"
          fill="none"
          stroke="#a5e1bc"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div>
        <strong className="block text-[24px] leading-none tracking-[-1.1px] text-white font-bold">
          Jeevan<span className="text-[#a5e1bc]">360</span>
        </strong>
        <small className="block text-[10px] text-[#b9d5c6] mt-1">
          Income changes. Protection shouldn&apos;t.
        </small>
      </div>
    </div>
  );
}
