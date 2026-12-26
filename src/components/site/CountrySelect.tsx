import { useState } from "react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listCountries } from "@/lib/countries";

type Props = { id: string; value: string; onChange: (code: string) => void };

export function CountrySelect({ id, value, onChange }: Props) {
  const [countries] = useState(listCountries);
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder="Escolha seu país" />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {countries.map((country) => (
          <SelectItem key={country.code} value={country.code}>
            {country.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
