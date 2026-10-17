import sys
import json
import re
import os
import subprocess

def main():
    print("=" * 60)
    print("  AURA RAG - CI/CD VERSION VERIFICATION")
    print("=" * 60)

    errors = []

    # 1. Python Runtime Version Check
    py_ver = sys.version_info
    py_ver_str = f"{py_ver.major}.{py_ver.minor}.{py_ver.micro}"
    print(f"[*] Python Runtime Version : {py_ver_str}")
    if py_ver < (3, 10):
        errors.append(f"Python version {py_ver_str} does not meet minimum requirement (>= 3.10)")
    else:
        print("    --> [PASS] Python runtime satisfies requirements")

    # 2. Node.js Runtime Version Check
    try:
        node_out = subprocess.check_output(["node", "--version"], stderr=subprocess.STDOUT).decode().strip()
        print(f"[*] Node.js Runtime Version: {node_out}")
        match = re.search(r"v(\d+)", node_out)
        if match:
            node_major = int(match.group(1))
            if node_major < 18:
                errors.append(f"Node.js version {node_out} is below recommended >= 18")
            else:
                print("    --> [PASS] Node.js runtime satisfies requirements")
    except Exception as e:
        print(f"[*] Node.js check warning: {e}")

    # 3. Backend pyproject.toml Version & Constraint Check
    pyproject_path = os.path.join("backend", "pyproject.toml")
    backend_version = "Unknown"
    if os.path.exists(pyproject_path):
        with open(pyproject_path, "r", encoding="utf-8") as f:
            content = f.read()
        match = re.search(r'version\s*=\s*["\']([^"\']+)["\']', content)
        if match:
            backend_version = match.group(1)
        print(f"[*] Backend pyproject Version: {backend_version}")
    else:
        errors.append(f"File not found: {pyproject_path}")

    # 4. Frontend package.json Version Check
    package_path = os.path.join("frontend", "package.json")
    frontend_version = "Unknown"
    if os.path.exists(package_path):
        with open(package_path, "r", encoding="utf-8") as f:
            pkg_data = json.load(f)
        frontend_version = pkg_data.get("version", "Unknown")
        print(f"[*] Frontend Package Version: {frontend_version}")
    else:
        errors.append(f"File not found: {package_path}")

    print("=" * 60)

    # Output to GitHub Actions Step Summary if available
    summary_path = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_path:
        with open(summary_path, "a", encoding="utf-8") as f:
            f.write("### 🔍 CI/CD Version Verification Report\n\n")
            f.write(f"- **Python Runtime**: `{py_ver_str}`\n")
            f.write(f"- **Backend Version**: `{backend_version}` (`backend/pyproject.toml`)\n")
            f.write(f"- **Frontend Version**: `{frontend_version}` (`frontend/package.json`)\n\n")

    if errors:
        print("\n[!] Version Check Failed with errors:")
        for err in errors:
            print(f"    - {err}")
        sys.exit(1)

    print("\n[SUCCESS] All version checks passed successfully.")

if __name__ == "__main__":
    main()
