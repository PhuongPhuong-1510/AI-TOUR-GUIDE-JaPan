import React from 'react';

interface Suggestion {
    id: number;
    image: string;
    title: string;
}

interface SuggestionsProps {
    suggestions: Suggestion[];
}

const Suggestions: React.FC<SuggestionsProps> = ({ suggestions }) => {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {suggestions.map((item) => (
                <div key={item.id} className="group cursor-pointer bg-white rounded-2xl p-3 hover:shadow-md transition duration-300 flex flex-col">
                    <div className="rounded-xl overflow-hidden h-40 mb-3 relative">
                        <img
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-cover transform group-hover:scale-105 transition duration-500"
                        />
                    </div>
                    <h4 className="text-lg font-medium text-slate-700 px-1">{item.title}</h4>
                </div>
            ))}
        </div>
    );
};

export default Suggestions;
