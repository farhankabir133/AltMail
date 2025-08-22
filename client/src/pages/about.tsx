import React from "react";

const founders = [
  {
    name: "Farhan Kabir",
  image: "/src/assets/Founders/farhan.png.png",
    site: "https://fkabir.netlify.app"
  },
  {
    name: "Razat Biswas",
  image: "/src/assets/Founders/razat.png.png",
    site: "https://johnsmith.com"
  }
];

export default function About() {
  return (
    <div className="max-w-2xl mx-auto py-16 px-4 animate-slide-up">
      <h1 className="text-3xl font-bold mb-6 gradient-text text-center">About <span className="text-primary">AltMail</span></h1>
      <div className="mb-8 text-lg text-muted-foreground space-y-4 text-justify">
        <p>
          <span className="font-semibold text-primary">AltMail</span> is a modern temporary email service built to help individuals and businesses <span className="font-semibold text-accent">protect their privacy</span>, <span className="font-semibold text-accent">reduce spam</span>, and <span className="font-semibold text-accent">streamline digital interactions</span>. Designed with <span className="font-semibold text-primary">speed</span>, <span className="font-semibold text-primary">security</span>, and <span className="font-semibold text-primary">simplicity</span> at its core, AltMail delivers a seamless way to generate disposable email addresses on demand.
        </p>
        <p>
          With <span className="font-semibold text-primary">real-time inbox functionality</span>, users can instantly receive messages without exposing their personal or business email accounts. This ensures a <span className="font-semibold text-accent">clean, secure, and distraction-free inbox experience</span>, whether you’re testing platforms, signing up for services, or safeguarding sensitive data.
        </p>
        <p>
          Our platform is built with <span className="font-semibold text-primary">scalable SaaS architecture</span>, ensuring <span className="font-semibold text-accent">reliability</span>, <span className="font-semibold text-accent">uptime</span>, and <span className="font-semibold text-accent">performance</span> for users worldwide. AltMail combines modern design with <span className="font-semibold text-primary">enterprise-grade privacy standards</span>, making it an essential tool for professionals, developers, and everyday users who value <span className="font-semibold text-accent">efficiency and control</span>.
        </p>
        <p>
          At AltMail, our mission is clear: to <span className="font-semibold text-primary">redefine temporary email</span> by providing a <span className="font-semibold text-accent">professional, secure, and user-friendly solution</span> that fits seamlessly into today’s digital workflows.
        </p>
      </div>
      <h2 className="text-2xl font-semibold mb-4 text-center gradient-text">Founders</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {founders.map(f => (
          <div key={f.name} className="flex flex-col items-center bg-card rounded-xl p-6 shadow-md">
            <img src={f.image} alt={f.name} className="w-24 h-24 rounded-full mb-4 object-cover border-4 border-primary shadow-lg" />
            <div className="text-xl font-bold mb-1 text-primary-gradient">{f.name}</div>
            <a href={f.site} target="_blank" rel="noopener noreferrer" className="text-primary underline font-medium">Personal Site</a>
          </div>
        ))}
      </div>
    </div>
  );
}
