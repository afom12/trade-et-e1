export function StatsBar() {
  const stats = [
    { value: "25,000+", label: "Verified Businesses" },
    { value: "150,000+", label: "Products & Services" },
    { value: "50,000+", label: "B2B Trade Deals" },
    { value: "10,000+", label: "Training Graduates" },
    { value: "1 Million+", label: "Monthly Visitors" },
  ];

  return (
    <section className="border-t border-gray-200 bg-white">
      <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-6">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center lg:text-left">
              <p className="text-xl font-extrabold text-[#0c244b] lg:text-2xl">
                {stat.value}
              </p>
              <p className="mt-0.5 text-xs font-medium text-gray-500">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
