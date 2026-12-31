// Accept one GitHub repository name, never a URL or a filesystem path.
export function projectBase(name) {
  if (!name) return "/";
  if (!/^[A-Za-z0-9_.-]+$/.test(name) || name === "." || name === "..") {
    throw new Error("Expected a repository name such as sisunena");
  }
  return `/${name}/`;
}
