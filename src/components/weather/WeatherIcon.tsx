interface Props {
  icon: string; // OWM icon code
  alt?: string;
  size?: number;
  className?: string;
}

export function WeatherIcon({ icon, alt = "weather", size = 80, className }: Props) {
  return (
    <img
      src={`https://openweathermap.org/img/wn/${icon}@4x.png`}
      alt={alt}
      width={size}
      height={size}
      className={className}
      style={{ filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.25))" }}
      loading="lazy"
    />
  );
}