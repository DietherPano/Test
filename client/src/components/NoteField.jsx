/** The owner's own words about a project. Other props go to the `<textarea>`. */
export function NoteField(props) {
  return (
    <label>
      What are you proud of? (optional)
      <textarea name="note" rows={3} maxLength={280} {...props} />
    </label>
  );
}
