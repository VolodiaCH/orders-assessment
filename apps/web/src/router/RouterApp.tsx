import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "../layout/Layout";
import { routes } from "./routes";

export default function RouterApp() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {routes.map(({ name, href, Component }) => (
          <Route
            key={name}
            index={href === "/"}
            path={href === "/" ? undefined : href}
            element={<Component />}
          />
        ))}
        <Route path="*" element={<Navigate to="/not-found" replace />} />
      </Route>
    </Routes>
  );
}
