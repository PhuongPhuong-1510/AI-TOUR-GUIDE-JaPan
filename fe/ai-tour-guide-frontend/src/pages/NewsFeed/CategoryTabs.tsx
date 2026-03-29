import React from 'react';

interface CategoryTabsProps {
    categories: string[];
    activeTab: string;
    setActiveTab: (tab: string) => void;
}

const CategoryTabs: React.FC<CategoryTabsProps> = ({ categories, activeTab, setActiveTab }) => {
    return (
        <div className="bg-white/60 backdrop-blur-md rounded-2xl p-2 inline-flex gap-1 mb-10 shadow-sm">
            {categories.map((cat) => (
                <button
                    key={cat}
                    onClick={() => setActiveTab(cat)}
                    className={`px-6 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
                        activeTab === cat ? 'bg-white shadow-sm text-pink-600' : 'text-slate-500 hover:text-pink-500 hover:bg-white/50'
                    }`}
                >
                    {cat}
                </button>
            ))}
        </div>
    );
};

export default CategoryTabs;
