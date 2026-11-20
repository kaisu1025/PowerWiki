import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  redirects() {
    const aliases = [
      ['developers/application-development', 'developers/quickstart'],
      ['developers/plugin-manual', 'developers/plugins'],
      ['developers/plugin-development', 'developers/plugin-recipes'],
      ['guide/first-task', 'developers/api-sdk'],
      ['developers/plugin-capabilities', 'developers/plugins'],
    ];
    return [
      ...aliases.flatMap(([from, to]) => [
        { source: `/docs/${from}`, destination: `/docs/${to}`, permanent: true },
        { source: `/docs/${from}.md`, destination: `/docs/${to}.md`, permanent: true },
        { source: `/llms.mdx/docs/${from}/content.md`, destination: `/llms.mdx/docs/${to}/content.md`, permanent: true },
      ]),
      ...['uppercase-plugin', 'powerxi-capabilities'].map(name => ({
        source: `/examples/${name}.zip`, destination: '/examples/powerxi-plugin-starter.zip', permanent: true,
      })),
      { source: '/examples/powerxi-application-capabilities.zip', destination: '/examples/powerxi-application-example.zip', permanent: true },
    ];
  },
};

export default withMDX(config);
