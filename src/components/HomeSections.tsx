import Hero from "@/components/Hero";
import ProofStrip from "@/components/ProofStrip";
import FrontierThreatDefense from "@/components/FrontierThreatDefense";
import LatestWriting, { type LatestWritingPost } from "@/components/LatestWriting";
import About from "@/components/About";
import Experience from "@/components/Experience";
import Projects from "@/components/Projects";
import GitHubProjects from "@/components/GitHubProjects";
import Certifications from "@/components/Certifications";
import Education from "@/components/Education";
import TechStack from "@/components/TechStack";
import Research from "@/components/Research";
import ContactCta from "@/components/ContactCta";
import { fetchGitHubRepos } from "@/lib/github";

/**
 * The home page, in reading order: who (hero, proof), the featured work, the
 * newest writing, then the record (focus, experience, projects, open source,
 * credentials, research) and a way to get in touch. Everything here is a
 * server component; the page ships no JavaScript of its own.
 */
export default async function HomeSections({ latestPosts }: { latestPosts: LatestWritingPost[] }) {
  const githubRepos = await fetchGitHubRepos();

  return (
    <>
      <Hero />
      <ProofStrip />
      <FrontierThreatDefense />
      <LatestWriting posts={latestPosts} rule={false} />
      <About />
      <Experience />
      <Projects />
      <GitHubProjects repos={githubRepos} />
      <Certifications />
      <Education />
      <TechStack />
      <Research />
      <ContactCta />
    </>
  );
}
