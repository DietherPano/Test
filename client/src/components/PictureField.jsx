import { useEffect, useRef } from 'react';
import { ErrorText } from './ErrorText.jsx';
import { PictureButton } from './PictureButton.jsx';

/** Shows a picture that has not been uploaded yet. */
function LocalPicture({ image }) {
  const imageRef = useRef(null);

  useEffect(() => {
    const address = URL.createObjectURL(image);
    imageRef.current.src = address;
    return () => URL.revokeObjectURL(address);
  }, [image]);

  return <img ref={imageRef} alt="" />;
}

/** The pictures to upload with a new project. The first one is shown at its stand. */
export function PictureField({ pictures, action, onChange }) {
  return (
    <fieldset>
      <legend>Pictures (optional)</legend>
      {pictures.length > 0 && (
        <div className="thumbnails">
          {pictures.map((image, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Remove picture ${index + 1}`}
              title="Remove"
              onClick={() => onChange(pictures.filter((other) => other !== image))}
            >
              <LocalPicture image={image} />
              <span aria-hidden>×</span>
            </button>
          ))}
        </div>
      )}
      <PictureButton
        count={pictures.length}
        action={action}
        onPick={(added) => onChange([...pictures, ...added])}
      />
      <ErrorText>{action.error}</ErrorText>
    </fieldset>
  );
}
