import React from "react";
import PageHeader from "../components/PageHeader.jsx";
import { usePageTitle } from "../hooks.js";

const EMAIL = "tongeapurva4@gmail.com";

export default function Contact() {
  usePageTitle("Contact");
  return (
    <>
      <PageHeader title="Contact">
        Questions about a match, a brand, or the data behind Dermadupe? Send us an email.
      </PageHeader>
      <a href={`mailto:${EMAIL}`} className="text-lg font-medium text-amber-900 underline">
        {EMAIL}
      </a>
    </>
  );
}
