import { imgUrl } from "../lib/img";

const storyImage = imgUrl("m3.jpg");

const SPECS = [
  { value: "3", label: "family workshops in Portugal" },
  { value: "480gsm", label: "our heaviest fleece" },
  { value: "300", label: "pieces per colour run" },
];

export function Story() {
  return (
    <section id="story">
      <div className="wrap story">
        <div className="ph">
          <img src={storyImage} alt="Model in a sun-faded denim jacket and snap track pants" loading="lazy" />
        </div>
        <div>
          <div className="eyebrow">Our story</div>
          <h2>Clothes that hang right.</h2>
          <p>
            Hangtime started in 2021 with one heavyweight hoodie and a simple rule: if it doesn't hang right on the rail, it won't hang
            right on you. Every piece is cut boxy, dropped at the shoulder and washed before it ships, so the fit you try on is the fit you keep.
          </p>
          <p>We work with three family workshops in northern Portugal and make in small runs. When a colour sells out, it's usually gone.</p>
          <div className="specs">
            {SPECS.map((s) => (
              <div className="spec" key={s.label}>
                <b>{s.value}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
