import { JSX } from "preact";

type ResumeLinkProps = Omit<JSX.IntrinsicElements["a"], "href" | "download">;

// Every link to the resume. data-native tells preact-router to leave the click to the browser;
// without it the router opens /resume.pdf as a page of the site, which is blank.
export const ResumeLink = (props: ResumeLinkProps) => <a {...props} href="/resume.pdf" download="Jay-Howard-Resume.pdf" data-native />;
